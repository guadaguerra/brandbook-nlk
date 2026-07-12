"use client"
import { useState } from "react"
import { z, ZodArray, ZodType } from "zod"
import { useStore } from "zustand"
import { useShallow } from "zustand/shallow"
import { createArray } from "../contexts/array"
import { FormArray } from "../types/array"
import { useDebounceMap } from "./use-debounce"

/**
 * Opciones de configuración para el hook useFormArray.
 *
 * @template T - Tipo de cada elemento del array
 */
export type UseFormArrayProps<T = any> = {
	/** Items existentes a sembrar; cada uno deriva su control del `schema.element` (D-21/D-30) */
	initial?: T[]
}

/**
 * Hook para manejar un formulario como array con elementos dinámicos.
 * Ideal para listas de elementos donde se pueden agregar, eliminar o reordenar items.
 *
 * Acepta exclusivamente un Zod array schema (D-27, restringido por tipo via `S extends ZodArray<ZodType>`):
 * el `schema.element` (elementSchema uniforme) se pasa directo a `createArray`, que materializa un
 * control por item. A diferencia de useFormObject/useFormControl, `initial` SÍ se conserva: los items de
 * un array son datos runtime reales, no un `.default()` de schema (D-30).
 *
 * @template S - Zod array schema del formulario
 * @param schema - Zod array schema; `z.infer<S>[number]` infiere el tipo de UN elemento
 * @param opt - Opciones adicionales de configuración (items iniciales)
 * @returns Control del formulario array con estado y métodos para manipularlo
 *
 * @example
 * ```typescript
 * const todoArray = useFormArray(z.array(z.string().min(1, "forms.required")), { initial: ["a", "b"] })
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
export function useFormArray<S extends ZodArray<ZodType>>(schema: S | z.ZodDefault<S>, opt: UseFormArrayProps<z.infer<S>[number]> = {}): FormArray<z.infer<S>[number]> {
	const debounceMap = useDebounceMap()

	// El schema puede venir envuelto en `.default([...])` a nivel array (D-35): los items del default
	// siembran el array (jerarquía superior al `.default()` del elemento). `opt.initial` gana si se pasa.
	const def = (schema as unknown as { _zod?: { def?: { type?: string; innerType?: S; defaultValue?: unknown } } })._zod?.def
	const array = (def?.type === "default" && def.innerType ? def.innerType : schema) as S
	const rawDefault = def?.type === "default" ? (typeof def.defaultValue === "function" ? (def.defaultValue as () => unknown)() : def.defaultValue) : undefined
	const initial = (opt.initial ?? (rawDefault as z.infer<S>[number][] | undefined) ?? []) as z.infer<S>[number][]

	// schema.element pierde el tipo del elemento (ZodArray<ZodType> -> output unknown); se recupera via z.infer<S>[number]
	const [formArray] = useState(() => createArray(array.element as ZodType<z.infer<S>[number]>, { debounce: debounceMap, initial }))

	const store = useStore(
		formArray,
		useShallow((state) => state)
	)

	return store
}
