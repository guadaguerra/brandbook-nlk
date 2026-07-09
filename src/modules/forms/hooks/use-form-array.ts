"use client"
import { useDebounceMap } from "@wolfden-ui/system"
import { useRef } from "react"
import { useStore } from "zustand"
import { useShallow } from "zustand/shallow"
import { createArray } from "../contexts/array"
import { FormArray, FormArrayStore } from "../interfaces/array"
import { ArraySchema } from "../interfaces/schema"

/**
 * Opciones de configuración para el hook useFormArray.
 */
export type UseFormArrayProps = {
	/** Tiempo de debounce en milisegundos para las validaciones (default: 500ms) */
	debounce?: number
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
export function useFormArray<T = any>(schema: ArraySchema<T>, opt: UseFormArrayProps = {}): FormArray<T> {
	const formArrayRef = useRef<FormArrayStore<T>>(null)
	const debounceMap = useDebounceMap(opt.debounce || 500)

	if (!formArrayRef.current) formArrayRef.current = createArray(schema, { debounce: opt.debounce == 0 ? undefined : debounceMap })

	formArrayRef.current!.getState()
	const store = useStore(
		formArrayRef.current!,
		useShallow((state) => state)
	)

	return store
}
